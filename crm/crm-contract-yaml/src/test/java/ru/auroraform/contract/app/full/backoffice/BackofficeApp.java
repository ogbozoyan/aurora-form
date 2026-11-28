package ru.auroraform.contract.app.full.backoffice;

import org.springframework.boot.SpringApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.web.bind.annotation.RestController;
import ru.auroraform.contract.backoffice.backoffie.BackofficeSettingsApi;

import static org.mockito.Mockito.mock;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;

@SpringBootConfiguration(proxyBeanMethods = false)
@EnableAutoConfiguration
public class BackofficeApp {

    static void main(String[] args) {
        SpringApplication.run(BackofficeApp.class, args);
    }

    @RestController
    interface SettingsContract extends BackofficeSettingsApi {
    }

    @Bean
    SettingsContract settingsContract() {
        return mock(SettingsContract.class);
    }
}
