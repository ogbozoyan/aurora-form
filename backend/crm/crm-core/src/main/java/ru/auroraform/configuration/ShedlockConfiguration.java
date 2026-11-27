package ru.auroraform.configuration;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.core.LockProvider;
import net.javacrumbs.shedlock.provider.jdbctemplate.JdbcTemplateLockProvider;
import net.javacrumbs.shedlock.spring.annotation.EnableSchedulerLock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/// [docs](https://github.com/lukas-krecan/ShedLock)
@Configuration
@EnableSchedulerLock(
    defaultLockAtLeastFor = "#{@shedlockProperties.defaultLockAtLeastFor.toString()}",
    defaultLockAtMostFor = "#{@shedlockProperties.defaultLockAtMostFor.toString()}")
@Slf4j
public class ShedlockConfiguration {
    @PostConstruct
    public void init() {
        log.info("shedlock is enabled");
    }

    @Bean
    public LockProvider lockProvider(JdbcTemplate jdbcTemplate, @Value("${spring.jpa.properties.hibernate.default_schema}") String schema) {
        return new JdbcTemplateLockProvider(
            JdbcTemplateLockProvider.Configuration.builder()
                .withJdbcTemplate(jdbcTemplate)
                .withTableName(schema + ".shedlock")
                .usingDbTime()
                .build()
        );
    }
}
