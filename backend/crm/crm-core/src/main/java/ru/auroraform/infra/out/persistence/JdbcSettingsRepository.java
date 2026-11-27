package ru.auroraform.infra.out.persistence;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import ru.auroraform.usecase.settings.SettingsRepository;

import java.util.Optional;

@Repository
public class JdbcSettingsRepository implements SettingsRepository {

    private final JdbcClient jdbc;

    public JdbcSettingsRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<String> findActiveValue(String key) {
        return jdbc.sql("""
                SELECT "value"::text FROM settings
                WHERE "key" = :key AND deleted_at IS NULL
                """)
            .param("key", key)
            .query(String.class)
            .optional();
    }

    @Override
    public void save(String key, String json) {
        jdbc.sql("""
                INSERT INTO settings ("key", "value") VALUES (:key, CAST(:json AS jsonb))
                ON CONFLICT ("key") DO UPDATE
                SET "value" = EXCLUDED."value", version = settings.version + 1,
                    updated_at = statement_timestamp(), deleted_at = NULL
                """)
            .param("key", key)
            .param("json", json)
            .update();
    }
}
