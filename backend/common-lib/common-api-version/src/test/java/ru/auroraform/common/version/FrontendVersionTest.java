package ru.auroraform.common.version;

import org.junit.jupiter.api.Test;
import org.springframework.context.support.GenericApplicationContext;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FrontendVersionTest {
    @Test
    void returnsApplicationVersionAndEnvironment() throws Exception {
        try (var context = new GenericApplicationContext()) {
            context.setEnvironment(new MockEnvironment()
                .withProperty("main.version", "test-version")
                .withProperty("main.stand", "test"));
            context.refresh();
            var controller = new FrontendCommonController(context, Optional.empty());
            var mvc = MockMvcBuilders.standaloneSetup(controller).build();

            mvc.perform(get("/api/v0/common/version"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value("test-version"))
                .andExpect(jsonPath("$.stand").value("test"))
                .andExpect(jsonPath("$.startupDate").isString())
                .andExpect(jsonPath("$.startupDate").isNotEmpty());
        }
    }
}
