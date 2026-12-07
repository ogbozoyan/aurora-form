package ru.auroraform.config.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

import static org.springframework.security.config.Customizer.withDefaults;

@Slf4j
@Configuration(proxyBeanMethods = false)
class BackofficeSecurity {
    @Bean
    SecurityFilterChain backofficeFilterChain(HttpSecurity http) {
        log.debug("backofficeFilterChain - start");
        SecurityFilterChain chain = http.securityMatcher("/api/*/back-office/**")
            .authorizeHttpRequests(requests -> requests.anyRequest().hasRole("PLATFORM_ADMIN"))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(AbstractHttpConfigurer::disable)
            .oauth2ResourceServer(server -> server.jwt(withDefaults()))
            .build();
        log.debug("backofficeFilterChain - end: configured");
        return chain;
    }
}
