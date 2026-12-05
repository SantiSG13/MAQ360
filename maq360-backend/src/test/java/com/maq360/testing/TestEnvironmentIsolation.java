package com.maq360.testing;

import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.context.config.ConfigDataEnvironmentPostProcessor;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/** Applies only to Boot launches with the test runtime on the classpath. */
public final class TestEnvironmentIsolation implements EnvironmentPostProcessor, Ordered {

    @Override
    public int getOrder() {
        return ConfigDataEnvironmentPostProcessor.ORDER - 1;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (environment.containsProperty("spring.datasource.url")
                || environment.containsProperty("spring.datasource.hikari.jdbc-url")
                || environment.containsProperty("spring.datasource.jndi-name")) {
            throw new IllegalStateException("MAQ360 test isolation: external datasource configuration is forbidden.");
        }

        environment.getPropertySources().addFirst(new MapPropertySource("maq360TestIsolation", Map.of(
                "spring.config.location", "classpath:/maq360-test.properties",
                "spring.config.additional-location", "",
                "spring.config.import", "",
                "spring.autoconfigure.exclude", String.join(",",
                        "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
                        "org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration",
                        "org.springframework.boot.autoconfigure.data.jpa.JpaRepositoriesAutoConfiguration"),
                "spring.jpa.hibernate.ddl-auto", "none",
                "spring.sql.init.mode", "never",
                "app.super-admin.provisioning.enabled", "false")));
    }
}
