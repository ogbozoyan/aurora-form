package ru.auroraform.contract.app.full.backoffice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;

@SpringBootConfiguration(proxyBeanMethods = false)
@EnableAutoConfiguration
public class BackofficeApp {

    static void main(String[] args) {
        SpringApplication.run(BackofficeApp.class, args);
    }
}
