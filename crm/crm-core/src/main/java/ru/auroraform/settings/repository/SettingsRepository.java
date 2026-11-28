package ru.auroraform.settings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import ru.auroraform.contract.backoffice.model.SettingDto;
import ru.auroraform.contract.backoffice.model.SettingSummaryDto;
import ru.auroraform.settings.entity.SettingEntity;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Optional;

public interface SettingsRepository extends JpaRepository<SettingEntity, String> {
    @Query("""
        select new ru.auroraform.contract.backoffice.model.SettingDto(s.key, s.version, s.createdAt, s.updatedAt, s.value)
        from SettingEntity s where s.key = :key and s.deletedAt is null
        """)
    Optional<SettingDto> findActive(String key);

    @Query("""
        select new ru.auroraform.contract.backoffice.model.SettingSummaryDto(s.key, s.version, s.createdAt, s.updatedAt)
        from SettingEntity s where s.key in :keys and s.deletedAt is null order by s.key
        """)
    List<SettingSummaryDto> findActiveSummaries(List<String> keys);

    @Modifying
    @Query("""
        insert into SettingEntity as s (key, value) values (:key, :value)
        on conflict (key) do update set value = excluded.value, version = s.version + 1,
            updatedAt = excluded.updatedAt, deletedAt = null
        where :overwrite = true or s.deletedAt is not null
        """)
    int upsert(String key, JsonNode value, boolean overwrite);

    @Modifying
    @Query("""
        update SettingEntity s set s.value = :value, s.version = s.version + 1,
            s.updatedAt = function(statement_timestamp as OffsetDateTime)
        where s.key = :key and s.version = :expectedVersion and s.deletedAt is null
        """)
    int replace(String key, JsonNode value, int expectedVersion);
}
