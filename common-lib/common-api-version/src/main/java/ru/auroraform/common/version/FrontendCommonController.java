package ru.auroraform.common.version;

import org.springframework.boot.info.BuildProperties;
import org.springframework.context.ApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

@RestController
public class FrontendCommonController implements FrontendCommonApi {

    private final String version;
    private final String configVersion;
    private final String stand;
    private final String commitHash;
    private final OffsetDateTime startupDate;

    public FrontendCommonController(ApplicationContext context, Optional<BuildProperties> buildProperties) {
        Environment environment = context.getEnvironment();
        version = environment.getProperty("main.version", buildProperties.map(BuildProperties::getVersion).orElse(""));
        configVersion = environment.getProperty("main.config-version", "");
        stand = environment.getProperty("main.stand", "");
        commitHash = environment.getProperty("COMMIT_SHA", "");
        startupDate = "PROD".equalsIgnoreCase(stand)
            ? null
            : Instant.ofEpochMilli(context.getStartupDate()).atOffset(ZoneOffset.UTC);
    }

    @Override
    public ResponseEntity<DevVersionInfo> version() {
        String commitHashShort = commitHash.substring(0, Math.min(8, commitHash.length()));
        return ResponseEntity.ok(new DevVersionInfo(version, configVersion, OffsetDateTime.now(), stand, startupDate, commitHash, commitHashShort));
    }
}
