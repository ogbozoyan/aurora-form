package ru.auroraform.common.outbox;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ru.auroraform.common.outbox.config.OutboxProperties;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@RequiredArgsConstructor
public class OutboxTaskExecutorRegistry {
    private final List<OutboxTaskExecutor> allOutboxTaskExecutors;
    private final OutboxProperties outboxProperties;
    @Getter
    private Set<OutboxTaskType> batchOutboxTaskTypes;
    @Getter
    private Set<OutboxTaskType> nonbatchOutboxTaskTypes;

    private Map<String, OutboxTaskExecutor> type2executor;

    @PostConstruct
    public void init() {
        type2executor = allOutboxTaskExecutors.stream()
            .collect(Collectors.toMap(key -> key.getSupportedType().name(), Function.identity()));
        batchOutboxTaskTypes = allOutboxTaskExecutors.stream().map(OutboxTaskExecutor::getSupportedType).filter(OutboxTaskType::isSupportsBatch).collect(Collectors.toSet());

        nonbatchOutboxTaskTypes = allOutboxTaskExecutors.stream().map(OutboxTaskExecutor::getSupportedType).collect(Collectors.toSet());
        nonbatchOutboxTaskTypes.removeAll(batchOutboxTaskTypes);

        for (OutboxTaskType value : batchOutboxTaskTypes) {
            if (outboxProperties.getOutboxBatchPropertiesByTaskType(value) == null) {
                throw new IllegalArgumentException("in 'outbox.batch-properties' not exists = " + value.name());
            }
        }

    }

    public OutboxTaskExecutor getExecutor(String outboxTaskType) {
        return type2executor.get(outboxTaskType);
    }

    public OutboxTaskExecutor getExecutor(OutboxTaskType outboxTaskType) {
        return type2executor.get(outboxTaskType.name());
    }

    public Set<OutboxTaskType> filter(Set<OutboxTaskType> outboxTaskTypes) {
        if (outboxTaskTypes == null || outboxTaskTypes.isEmpty()) {
            return Set.of();
        }

        return outboxTaskTypes.stream()
            .filter(it -> type2executor.containsKey(it.name()))
            .collect(Collectors.toSet());
    }

    public Optional<OutboxTaskType> filter(OutboxTaskType outboxTaskType) {
        if (outboxTaskType == null) {
            return Optional.empty();
        }

        if (type2executor.containsKey(outboxTaskType.name())) {
            return Optional.of(outboxTaskType);
        }

        return Optional.empty();
    }
}
