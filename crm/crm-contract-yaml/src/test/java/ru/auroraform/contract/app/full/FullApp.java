package ru.auroraform.contract.app.full;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;
import ru.auroraform.contract.app.full.backoffice.BackofficeApp;
import ru.auroraform.contract.app.full.frontend.FrontendApp;

@SpringBootConfiguration(proxyBeanMethods = false)
@EnableAutoConfiguration
@Import({FrontendApp.class, BackofficeApp.class})
public class FullApp {

    static void main(String[] args) {
        SpringApplication.run(FullApp.class, args);
    }
}
