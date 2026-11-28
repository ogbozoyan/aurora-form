package ru.auroraform.contract;

import io.swagger.v3.core.util.Yaml;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Paths;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import ru.auroraform.contract.app.full.FullApp;
import ru.auroraform.contract.app.full.backoffice.BackofficeApp;
import ru.auroraform.contract.app.full.frontend.FrontendApp;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GenerateAndRefreshOpenApiYamlTest {

    static Stream<Arguments> specifications() {
        return Stream.of(
            Arguments.of(FullApp.class, "aurora-form.yaml"),
            Arguments.of(FrontendApp.class, "aurora-form-frontend.yaml"),
            Arguments.of(BackofficeApp.class, "aurora-form-back-office.yaml")
        );
    }

    @ParameterizedTest(name = "{1}")
    @MethodSource("specifications")
    void generateAndValidate(Class<?> application, String fileName) {
        new WebApplicationContextRunner()
            .withUserConfiguration(application)
            .withPropertyValues("springdoc.api-docs.version=openapi_3_0", "springdoc.writer-with-order-by-keys=true")
            .withBean(OpenAPI.class, () -> new OpenAPI().info(new Info().title("Aurora Form").version("v0"))
                .addServersItem(new Server().url("/")).paths(new Paths()))
            .run(context -> {
                String yaml = MockMvcBuilders.webAppContextSetup(context).build()
                    .perform(get("/v3/api-docs.yaml"))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
                validateParameters(Yaml.mapper().readValue(yaml, OpenAPI.class));
                Path file = Path.of("src/main/resources", fileName);
                String snapshot = Files.exists(file)
                    ? Files.readString(file)
                    : "";
                if (!yaml.equals(snapshot)) {
                    Files.writeString(file, yaml);
                }
                assertEquals(snapshot, yaml, "Обновлена спецификация " + fileName);
            });
    }

    private void validateParameters(OpenAPI specification) {
        specification.getPaths().forEach((path, item) -> item.readOperations().forEach(operation -> {
            if (operation.getParameters() != null) {
                operation.getParameters().stream().filter(parameter -> parameter.get$ref() == null).forEach(parameter ->
                    assertNotNull(parameter.getIn(), path + ": " + parameter.getName()));
            }
        }));
    }
}
