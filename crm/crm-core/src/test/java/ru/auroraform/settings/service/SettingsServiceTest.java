package ru.auroraform.settings.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import ru.auroraform.contract.backoffice.model.SettingDto;
import ru.auroraform.settings.model.CoreSettingData;
import ru.auroraform.settings.repository.SettingHistoryRepository;
import ru.auroraform.settings.repository.SettingsRepository;
import ru.auroraform.testing.BaseTest;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.JsonNodeFactory;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static ru.auroraform.settings.model.SettingsType.CORE;

@Transactional
class SettingsServiceTest extends BaseTest {

    @Autowired
    private SettingsService settings;

    @Autowired
    private SettingHistoryRepository history;

    @Autowired
    private SettingsRepository repository;

    @Test
    void creatingANewKeyStartsHistoryOnceAndRejectsStaleWrites() {
        String key = "TEST_NEW_SETTING";
        JsonNode json = JsonNodeFactory.instance.objectNode().put("pageSize", 20);

        assertThat(repository.upsert(key, json, false)).isOne();
        assertThat(repository.findActive(key)).get().extracting(SettingDto::getVersion).isEqualTo(1);
        assertThat(repository.upsert(key, json, false)).isZero();
        assertThat(repository.replace(key, json, 0)).isZero();
        assertThat(repository.replace(key, json, 1)).isOne();
        assertThat(repository.findActive(key)).get().extracting(SettingDto::getVersion).isEqualTo(2);
        assertThat(history.findValue(key, 1)).contains(json);
        assertThat(history.findValue(key, 2)).contains(json);
        assertThat(history.findValue(key, 3)).isEmpty();
    }

    @Test
    void missingAndDeletedSettingsUseTheDefault() {
        jdbcTemplate.update("UPDATE settings SET deleted_at = now() WHERE key = ?", CORE.name());
        CoreSettingData defaults = new CoreSettingData(10);
        assertThat(settings.getOrDefault(CORE, () -> defaults)).isEqualTo(defaults);

        settings.save(CORE, new CoreSettingData(20));
        assertThat(settings.findSettings(CORE)).contains(new CoreSettingData(20));

        jdbcTemplate.update("UPDATE settings SET deleted_at = now() WHERE \"key\" = ?", CORE.name());
        assertThat(settings.getOrDefault(CORE, () -> defaults)).isEqualTo(defaults);

        settings.updateSettings(CORE.name(), "{\"pageSize\":30}");
        assertThat(settings.findSettings(CORE)).contains(new CoreSettingData(30));
        assertThat(jdbcTemplate.queryForObject("SELECT version FROM settings WHERE \"key\" = ?", Integer.class, CORE.name()))
            .isEqualTo(3);
    }

    @Test
    void invalidJsonUpdatePreservesTheSavedValue() {
        settings.save(CORE, new CoreSettingData(20));

        assertThatThrownBy(() -> settings.updateSettings("UNKNOWN", "{}"))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> settings.updateSettings(CORE.name(), "{\"pageSize\":[]}"))
            .isInstanceOf(JacksonException.class);

        assertThat(settings.findSettings(CORE)).contains(new CoreSettingData(20));
    }
}
