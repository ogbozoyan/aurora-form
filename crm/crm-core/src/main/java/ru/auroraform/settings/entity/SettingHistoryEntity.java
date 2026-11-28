package ru.auroraform.settings.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tools.jackson.databind.JsonNode;

import java.io.Serializable;

@Entity
@Immutable
@Table(name = "settings_history")
@IdClass(SettingHistoryEntity.VersionId.class)
public class SettingHistoryEntity {
    @Id
    private String key;
    @Id
    private int version;
    @JdbcTypeCode(SqlTypes.JSON)
    private JsonNode value;

    @NoArgsConstructor
    @AllArgsConstructor
    @EqualsAndHashCode
    public static class VersionId implements Serializable {
        private String key;
        private int version;
    }
}
