package ru.auroraform.common.outbox;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;
import lombok.experimental.FieldNameConstants;

import java.util.Map;

@Data
@FieldNameConstants
public abstract class OutboxTaskData {
    private Map<String, String> mdcContext;

    @JsonIgnore
    public abstract OutboxTaskType getType();
}
