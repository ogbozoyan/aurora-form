package ru.auroraform.contract.app.full.frontend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;
import ru.auroraform.common.version.DevVersionInfo;
import ru.auroraform.common.version.FrontendCommonApi;

@SpringBootConfiguration(proxyBeanMethods = false)
@EnableAutoConfiguration
public class FrontendApp {

    static void main(String[] args) {
        SpringApplication.run(FrontendApp.class, args);
    }

    @RestController
    static class FrontendCommon implements FrontendCommonApi {

        @Override
        public ResponseEntity<DevVersionInfo> version() {
            return ResponseEntity.ok().build();
        }
    }
}
