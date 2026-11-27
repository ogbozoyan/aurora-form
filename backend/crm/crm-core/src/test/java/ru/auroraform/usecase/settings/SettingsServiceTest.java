package ru.auroraform.usecase.settings;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import ru.auroraform.domains.settings.SettingsType;
import ru.auroraform.testing.BaseTest;
import tools.jackson.core.JacksonException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Import(SettingsServiceTest.Configuration.class)
@Transactional
class SettingsServiceTest extends BaseTest {

    private static final SettingsType<Preferences> PREFERENCES = new SettingsType<>("TEST_PREFERENCES", Preferences.class);

    @Autowired
    private SettingsService settings;

    @Autowired
    private SettingsReplicationService replication;

    @Test
    void missingAndDeletedSettingsUseTheDefault() {
        Preferences defaults = new Preferences(10);
        assertThat(settings.getOrDefault(PREFERENCES, () -> defaults)).isEqualTo(defaults);

        settings.save(PREFERENCES, new Preferences(20));
        assertThat(settings.findSettings(PREFERENCES)).contains(new Preferences(20));

        jdbcTemplate.update("UPDATE settings SET deleted_at = now() WHERE \"key\" = ?", PREFERENCES.key());
        assertThat(settings.getOrDefault(PREFERENCES, () -> defaults)).isEqualTo(defaults);

        replication.updateSettings(PREFERENCES.key(), "{\"pageSize\":30}");
        assertThat(settings.findSettings(PREFERENCES)).contains(new Preferences(30));
        assertThat(jdbcTemplate.queryForObject("SELECT version FROM settings WHERE \"key\" = ?", Integer.class, PREFERENCES.key()))
            .isEqualTo(1);
    }

    @Test
    void invalidReplicationPreservesTheSavedValue() {
        settings.save(PREFERENCES, new Preferences(20));

        assertThatThrownBy(() -> replication.updateSettings("UNKNOWN", "{}"))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> replication.updateSettings(PREFERENCES.key(), "{\"pageSize\":[]}"))
            .isInstanceOf(JacksonException.class);

        assertThat(settings.findSettings(PREFERENCES)).contains(new Preferences(20));
    }

    record Preferences(int pageSize) {
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Configuration {

        @Bean
        SettingsType<Preferences> preferencesType() {
            return PREFERENCES;
        }
    }
}
