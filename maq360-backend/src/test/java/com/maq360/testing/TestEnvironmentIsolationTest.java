package com.maq360.testing;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.context.TestConfiguration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TestEnvironmentIsolationTest {

    @Test
    void usesOnlyTestConfigAndBlocksDatasourceAutoconfiguration() {
        try (var context = bootstrap().run(
                "--spring.config.location=file:./maq360-config-must-not-load.properties",
                "--spring.config.import=file:./maq360-import-must-not-load.properties",
                "--spring.autoconfigure.exclude=",
                "--spring.jpa.hibernate.ddl-auto=update")) {
            var environment = context.getEnvironment();
            assertEquals("maq360-test", environment.getProperty("spring.application.name"));
            assertEquals("none", environment.getProperty("spring.jpa.hibernate.ddl-auto"));
            assertTrue(context.getBeansOfType(DataSource.class).isEmpty());
        }
    }

    @Test
    void rejectsExplicitJdbcUrlBeforeStartup() {
        var error = assertThrows(IllegalStateException.class, () -> bootstrap()
                .run("--spring.datasource.url=jdbc:postgresql://127.0.0.1:1/maq360_guard"));

        assertEquals("MAQ360 test isolation: external datasource configuration is forbidden.", error.getMessage());
    }

    private SpringApplicationBuilder bootstrap() {
        return new SpringApplicationBuilder(ProbeConfiguration.class)
                .web(WebApplicationType.NONE);
    }

    @TestConfiguration
    @EnableAutoConfiguration
    static class ProbeConfiguration {
    }
}
