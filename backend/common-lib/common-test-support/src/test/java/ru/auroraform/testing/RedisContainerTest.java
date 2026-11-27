package ru.auroraform.testing;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.data.redis.autoconfigure.DataRedisAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = RedisContainerTest.RedisConfiguration.class, webEnvironment = SpringBootTest.WebEnvironment.NONE)
class RedisContainerTest extends BaseTestContainers {
    @Autowired
    private RedisConnectionFactory redis;

    @Test
    void connectsToRedisUsingContainerProperties() {
        try (var connection = redis.getConnection()) {
            assertThat(connection.ping()).isEqualTo("PONG");
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ImportAutoConfiguration(DataRedisAutoConfiguration.class)
    static class RedisConfiguration {
    }
}
