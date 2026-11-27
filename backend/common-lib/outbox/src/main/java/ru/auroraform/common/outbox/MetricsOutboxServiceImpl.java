package ru.auroraform.common.outbox;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Tag;
import lombok.AllArgsConstructor;

import java.time.Duration;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

@AllArgsConstructor
public class MetricsOutboxServiceImpl implements MetricsOutboxService {
    public final static String OUTBOX_TASKS_CREATED_COUNT_METRIC = "outbox_tasks_created_count";
    public final static String OUTBOX_TASKS_END_TIME_METRIC = "outbox_tasks_end_time";
    public final static String OUTBOX_TASKS_CREATED_COUNT_TYPE_TAG = "type";

    public final static String OUTBOX_TASKS_COMPLETED_COUNT_METRIC = "outbox_tasks_completed_count";
    public final static String OUTBOX_TASKS_COMPLETED_COUNT_TYPE_TAG = "type";
    public final static String OUTBOX_TASKS_COMPLETED_COUNT_STATUS_TAG = "status";

    public final static String OUTBOX_TASKS_IN_PROGRESS_COUNT_METRIC = "outbox_tasks_in_progress_count";
    public final static String OUTBOX_TASKS_IN_PROGRESS_COUNT_TYPE_TAG = "type";

    public final static String OUTBOX_BATCH_TASKS_COMPLETED_COUNT_METRIC = "outbox_batch_tasks_completed";
    public final static String OUTBOX_BATCH_TASKS_DURATION = "outbox_batch_tasks_duration";

    private final MeterRegistry meterRegistry;

    private final Map<String, AtomicInteger> outboxTaskGauges = new ConcurrentHashMap<>();

    @Override
    public void taskCreated(String type) {
        meterRegistry.counter(OUTBOX_TASKS_CREATED_COUNT_METRIC, List.of(Tag.of(OUTBOX_TASKS_CREATED_COUNT_TYPE_TAG, type)))
            .increment();
    }

    @Override
    public void taskCompleted(String type, OutboxTaskStatus status) {
        meterRegistry.counter(OUTBOX_TASKS_COMPLETED_COUNT_METRIC,
                List.of(Tag.of(OUTBOX_TASKS_COMPLETED_COUNT_TYPE_TAG, type), Tag.of(OUTBOX_TASKS_COMPLETED_COUNT_STATUS_TAG, status.name())))
            .increment();

    }

    @Override
    public void taskInProgress(String type) {
        meterRegistry.counter(OUTBOX_TASKS_IN_PROGRESS_COUNT_METRIC, List.of(Tag.of(OUTBOX_TASKS_IN_PROGRESS_COUNT_TYPE_TAG, type)))
            .increment();
    }

    @Override
    public void timer(String type, Duration between) {
        meterRegistry.timer(OUTBOX_TASKS_END_TIME_METRIC, "type", type)
            .record(between);
    }

    @Override
    public void batchTaskCompleted(String type, OutboxTaskStatus status, int count) {
        meterRegistry.counter(OUTBOX_BATCH_TASKS_COMPLETED_COUNT_METRIC,
            List.of(Tag.of(OUTBOX_TASKS_COMPLETED_COUNT_TYPE_TAG, type), Tag.of(OUTBOX_TASKS_COMPLETED_COUNT_STATUS_TAG, status.name()))
        ).increment(count);
    }

    @Override
    public void batchTime(String type, Duration between) {
        meterRegistry.timer(OUTBOX_BATCH_TASKS_DURATION, "type", type).record(between);
    }

    @Override
    public void countAllTypesAndStatuses(List<OutboxTaskTypeCounter> data) {
        for (OutboxTaskTypeCounter d : data) {
            String key = d.getType() + d.getStatus();
            if (!outboxTaskGauges.containsKey(key)) {
                AtomicInteger value = new AtomicInteger();
                meterRegistry.gauge(
                    "outbox_tasks_count",
                    List.of(
                        Tag.of("type", d.getType()),
                        Tag.of("status", d.getStatus())),
                    value);
                outboxTaskGauges.put(key, value);
            }

            outboxTaskGauges.get(key).set(d.getCount());
        }
        {
            Set<String> existsKeys = outboxTaskGauges.keySet();
            Set<String> findKeys = data.stream()
                .map(d -> d.getType() + d.getStatus())
                .collect(Collectors.toSet());
            Collection<String> toSetZero = existsKeys.stream().filter(key -> !findKeys.contains(key)).toList();
            for (String key : toSetZero) {
                outboxTaskGauges.get(key).set(0);
            }
        }
    }
}
