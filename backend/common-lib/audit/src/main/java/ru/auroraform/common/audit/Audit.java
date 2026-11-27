package ru.auroraform.common.audit;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Audit {
    String value();

    String entityIdPath();

    String entityNamePath() default "";

    String requestDataPath() default "";

    String tenantIdPath() default "";

    Source source() default Source.BACKOFFICE;

    enum Source {
        BACKOFFICE, CRM
    }
}
