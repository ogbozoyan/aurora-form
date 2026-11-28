package ru.auroraform.common.audit;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.expression.MethodBasedEvaluationContext;
import org.springframework.core.DefaultParameterNameDiscoverer;
import org.springframework.expression.EvaluationContext;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import ru.auroraform.common.request.RequestParamUtil;
import ru.auroraform.common.request.context.HttpHeadersContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.lang.reflect.Method;
import java.security.Principal;
import java.time.Instant;

@Aspect
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "audit.enabled", havingValue = "true")
public class AuditAspect {
    private final AuditRepository repository;
    private final ObjectMapper mapper;
    private final PlatformTransactionManager transactions;
    private final SpelExpressionParser parser = new SpelExpressionParser();
    private final DefaultParameterNameDiscoverer parameters = new DefaultParameterNameDiscoverer();

    @Around("@annotation(audit) && execution(public * *(..))")
    public Object around(ProceedingJoinPoint call, Audit audit) throws Throwable {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            return call.proceed();
        }
        TransactionStatus transaction = transactions.getTransaction(TransactionDefinition.withDefaults());
        Object result;
        try {
            result = call.proceed();
            if (!(result instanceof ResponseEntity<?> response) || response.getStatusCode().is2xxSuccessful()) {
                saveAudit(call, audit, result, attributes);
            }
        } catch (Throwable failure) {
            transactions.rollback(transaction);
            throw failure;
        }
        transactions.commit(transaction);
        return result;
    }

    private void saveAudit(ProceedingJoinPoint call, Audit audit, Object result, ServletRequestAttributes attributes) {
        HttpServletRequest request = attributes.getRequest();
        Method method = ((MethodSignature) call.getSignature()).getMethod();
        MethodBasedEvaluationContext context = new MethodBasedEvaluationContext(call.getTarget(), method, call.getArgs(), parameters);
        String requestId = HttpHeadersContext.get(RequestParamUtil.X_CORRELATION_ID_HEADER_NAME);
        context.setVariable("requestId", requestId);
        context.setVariable("result", result);
        String tenant = text(audit.tenantIdPath(), context);
        if (audit.source() == Audit.Source.CRM && (tenant == null || tenant.isBlank())) {
            throw new IllegalStateException("CRM audit requires a tenant identifier");
        }
        Principal actor = request.getUserPrincipal();
        JsonNode changes = audit.requestDataPath().isEmpty()
            ? mapper.createObjectNode()
            : mapper.valueToTree(parser.parseExpression(audit.requestDataPath()).getValue(context));
        AuditEvent event = new AuditEvent(audit.source(), tenant, actor == null
            ? null
            : actor.getName(),
            request.getMethod(), audit.value(), text(audit.entityIdPath(), context), text(audit.entityNamePath(), context),
            changes, requestId, Instant.now());
        repository.saveAndFlush(event);
    }

    private String text(String expression, EvaluationContext context) {
        return expression.isEmpty()
            ? null
            : parser.parseExpression(expression).getValue(context, String.class);
    }
}
