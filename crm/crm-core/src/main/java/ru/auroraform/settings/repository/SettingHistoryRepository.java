package ru.auroraform.settings.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import ru.auroraform.settings.entity.SettingHistoryEntity;
import tools.jackson.databind.JsonNode;

import java.util.Optional;

public interface SettingHistoryRepository extends Repository<SettingHistoryEntity, SettingHistoryEntity.VersionId> {
    @Query("select h.value from SettingHistoryEntity h where h.key = :key and h.version = :version")
    Optional<JsonNode> findValue(String key, int version);
}
