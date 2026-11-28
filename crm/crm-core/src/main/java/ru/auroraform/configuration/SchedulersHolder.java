package ru.auroraform.configuration;

import lombok.SneakyThrows;
import lombok.extern.slf4j.Slf4j;
import org.springframework.aop.framework.AopProxyUtils;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ApplicationContextAware;
import org.springframework.core.MethodIntrospector;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

@Slf4j
@Component
public class SchedulersHolder implements BeanPostProcessor, ApplicationContextAware {
    private final Map<String, Method> beanName2scheduledMethod = new HashMap<>();
    private ApplicationContext applicationContext;

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
        Class<?> targetClass = AopProxyUtils.ultimateTargetClass(bean);
        Map<Method, Set<Scheduled>> annotatedMethods = MethodIntrospector.selectMethods(
            targetClass,
            (MethodIntrospector.MetadataLookup<Set<Scheduled>>) method -> {
                Set<Scheduled> scheduledAnnotations = AnnotatedElementUtils.getMergedRepeatableAnnotations(method, Scheduled.class);
                return (!scheduledAnnotations.isEmpty()
                    ? scheduledAnnotations
                    : null);
            });
        if (!annotatedMethods.isEmpty()) {
            log.info("add bean with name = {}", beanName);
            beanName2scheduledMethod.put(beanName, annotatedMethods.keySet().stream().toList().getFirst());
        }
        return bean;
    }

    @SneakyThrows
    public void callSchedulerByName(String name) {
        if (!beanName2scheduledMethod.containsKey(name)) {
            throw new RuntimeException(
                "scheduler name = " + name + " is incorrect. possible values = " + String.join(", ", beanName2scheduledMethod.keySet()));
        }

        Object bean = applicationContext.getBean(name);
        Method method = beanName2scheduledMethod.get(name);
        method.invoke(bean);
    }

    @Override
    public void setApplicationContext(ApplicationContext applicationContext) {
        this.applicationContext = applicationContext;
    }

    public Set<String> getSchedulerNames() {
        log.debug("getSchedulerNames: beanName2scheduledMethod {}", beanName2scheduledMethod.keySet());
        return beanName2scheduledMethod.keySet();
    }
}
