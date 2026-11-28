package ru.auroraform.testing;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.util.function.SingletonSupplier;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.function.Supplier;

public abstract class BaseTestContainers extends AbstractIntegrationTest {
    private static final int REDIS_PORT = 6379;
    private static final Supplier<PostgreSQLContainer> POSTGRES = shared(() -> new PostgreSQLContainer("postgres:16-alpine"));
    private static final Supplier<GenericContainer<?>> REDIS = shared(() -> new GenericContainer<>("redis:7-alpine").withExposedPorts(REDIS_PORT));
    private static final Supplier<KafkaContainer> KAFKA = shared(() -> new KafkaContainer("apache/kafka-native:3.8.0"));

    @DynamicPropertySource
    static void containerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", () -> REDIS.get().getHost());
        registry.add("spring.data.redis.port", () -> REDIS.get().getMappedPort(REDIS_PORT));
        registry.add("spring.kafka.bootstrap-servers", () -> KAFKA.get().getBootstrapServers());

        String url = System.getenv("TEST_DATABASE_JDBC_URL");
        if (url != null && !url.isBlank()) {
            registry.add("spring.datasource.url", () -> url);
            registry.add("spring.datasource.username", () -> System.getenv("TEST_DATABASE_USERNAME"));
            registry.add("spring.datasource.password", () -> System.getenv("TEST_DATABASE_PASSWORD"));
            return;
        }
        registry.add("spring.datasource.url", () -> POSTGRES.get().getJdbcUrl());
        registry.add("spring.datasource.username", () -> POSTGRES.get().getUsername());
        registry.add("spring.datasource.password", () -> POSTGRES.get().getPassword());
    }

    private static <T extends GenericContainer<?>> Supplier<T> shared(Supplier<T> factory) {
        return SingletonSupplier.of(() -> {
            T container = factory.get();
            container.start();
            return container;
        });
    }
}
