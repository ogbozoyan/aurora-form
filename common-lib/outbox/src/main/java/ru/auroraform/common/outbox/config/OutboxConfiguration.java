package ru.auroraform.common.outbox.config;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Metrics;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import ru.auroraform.common.outbox.DeleteOldOutboxTaskScheduler;
import ru.auroraform.common.outbox.MetricsOutboxService;
import ru.auroraform.common.outbox.MetricsOutboxServiceImpl;
import ru.auroraform.common.outbox.OutboxTask;
import ru.auroraform.common.outbox.OutboxTaskBatchScheduler;
import ru.auroraform.common.outbox.OutboxTaskExecutor;
import ru.auroraform.common.outbox.OutboxTaskExecutorRegistry;
import ru.auroraform.common.outbox.OutboxTaskLockRepository;
import ru.auroraform.common.outbox.OutboxTaskRepository;
import ru.auroraform.common.outbox.OutboxTaskScheduler;
import ru.auroraform.common.outbox.OutboxTaskService;
import ru.auroraform.common.outbox.OutboxTaskServiceImpl;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

@Configuration(proxyBeanMethods = false)
public class OutboxConfiguration {
    @Bean
    @ConfigurationProperties("outbox")
    public OutboxProperties outboxProperties() {
        return new OutboxProperties();
    }

    @Bean
    public OutboxTaskService outboxTaskService(OutboxTaskLockRepository locks, OutboxTaskRepository tasks,
                                               OutboxProperties properties, ObjectMapper mapper) {
        OutboxTask.setObjectMapper(mapper);
        return new OutboxTaskServiceImpl(locks, tasks, properties);
    }

    @Bean
    public OutboxTaskExecutorRegistry outboxTaskExecutorRegistry(List<OutboxTaskExecutor> executors, OutboxProperties properties) {
        return new OutboxTaskExecutorRegistry(executors, properties);
    }

    @Bean
    public MetricsOutboxService metricsOutboxService(ObjectProvider<MeterRegistry> registries) {
        return new MetricsOutboxServiceImpl(registries.getIfAvailable(() -> Metrics.globalRegistry));
    }

    @Configuration(proxyBeanMethods = false)
    @EnableScheduling
    @ConditionalOnProperty(name = "outbox.enabled", havingValue = "true", matchIfMissing = true)
    static class Schedulers {
        @Bean
        OutboxTaskScheduler outboxTaskScheduler(OutboxProperties properties, OutboxTaskService service, OutboxTaskExecutorRegistry registry,
                                                OutboxTaskRepository repository, MetricsOutboxService metrics) {
            return new OutboxTaskScheduler(properties, service, registry, repository, metrics);
        }

        @Bean
        OutboxTaskBatchScheduler outboxTaskBatchScheduler(OutboxProperties properties, OutboxTaskService service, OutboxTaskExecutorRegistry registry,
                                                          OutboxTaskRepository repository, MetricsOutboxService metrics) {
            return new OutboxTaskBatchScheduler(properties, service, registry, repository, metrics);
        }

        @Bean
        DeleteOldOutboxTaskScheduler deleteOldOutboxTaskScheduler(OutboxProperties properties, OutboxTaskRepository repository, OutboxTaskLockRepository locks) {
            return new DeleteOldOutboxTaskScheduler(properties, repository, locks);
        }
    }
}
