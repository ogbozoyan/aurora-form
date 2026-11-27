package ru.auroraform.common.outbox;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface OutboxTaskRepository extends JpaRepository<OutboxTask, UUID> {

    @Query("""
        from OutboxTask ot
        where ot.entityId in :entityIds
        and ot.status = 'NEW'
        and (ot.startAfterAt <= current_timestamp() or ot.startAfterAt is null)
        and (ot.expiresAt >= current_timestamp() or ot.expiresAt is null)
        and ot.type in (:taskTypes)
        and not exists (
            from OutboxTask ot_in_progress
            where ot_in_progress.entityId = ot.entityId
            and ot_in_progress.type = ot.type
            and ot_in_progress.status = 'IN_PROGRESS'
        )
        order by ot.createdAt, ot.id
        """)
    List<OutboxTask> findNewTasksByEntityIds(Set<String> taskTypes, List<UUID> entityIds);

    @Query(nativeQuery = true, value = """
        delete from {h-schema}outbox_task
        where id in (
            select id
            from {h-schema}outbox_task
            where created_at < :deadline
              and status in ('SUCCESS', 'SKIPPED', 'ERROR', 'EXPIRED')
            order by created_at, id
            limit :batchSize for update skip locked
        )""")
    @Modifying
    @Transactional
    int deleteAllBy(OffsetDateTime deadline, int batchSize);

    @Modifying
    @Transactional
    @Query(nativeQuery = true, value = """
        delete from {h-schema}outbox_task
        where id in (
            select id
            from {h-schema}outbox_task
            where type = :taskType
              and status in :statuses
              and created_at < :deadline
            order by created_at, id
            limit :batchSize for update skip locked
        )""")
    int runPerTaskCleanUp(String taskType, List<String> statuses, OffsetDateTime deadline, int batchSize);

    @Query("""
        update OutboxTask
        set status = :newStatus, version = version + 1, updatedAt = offset_datetime
        where updatedAt <= :olderThat
        and status = :oldStatus
        """)
    @Modifying
    @Transactional
    int updateOldTasks(OutboxTaskStatus oldStatus, OutboxTaskStatus newStatus, OffsetDateTime olderThat);

    @Query(nativeQuery = true, value = """
        with expired as (
        update {h-schema}outbox_task
        set status = 'EXPIRED', version = version + 1, updated_at = now()
        where expires_at <= now()
        and status = 'NEW'
        returning entity_id, type
        ) select entity_id as "entityId", type from expired
        """)
    @Transactional
    List<UpdatedExpiredOutboxTaskView> updateExpiredTasks();

    List<OutboxTask> findAllByEntityId(UUID entityId);

    int countByTypeAndStatus(String type, OutboxTaskStatus status);

    @Query(nativeQuery = true, value = """
        select o.type, count(*) from {h-schema}outbox_task o
        where status in :#{#statuses.![name()]}
        group by o.type
        """)
    List<OutboxTaskTypeCounter> countByTypesAndStatuses(Collection<OutboxTaskStatus> statuses);

    @Query(nativeQuery = true, value = """
        update {h-schema}outbox_task
        set status = :#{#newStatus.name()},
        updated_at = now(), version = version + 1
        where status = :#{#expectedStatus.name()}
        and updated_at < :olderThat
        and type = :#{#type.name()}
        """)
    @Modifying
    @Transactional
    int expireOutboxTask(OffsetDateTime olderThat, OutboxTaskStatus expectedStatus, OutboxTaskStatus newStatus, OutboxTaskType type);

    @Query(nativeQuery = true, value = """
        select * from {h-schema}outbox_task o
        where type = :#{#type.name()}
        and o.entity_id = :entityId
        and o.status in :#{#statuses.![name()]}
        """)
    List<OutboxTask> findByTypeAndEntityIdAndStatus(UUID entityId, Collection<OutboxTaskStatus> statuses, OutboxTaskType type);

    @Modifying
    @Transactional
    @Query(nativeQuery = true, value = """
            refresh materialized view concurrently {h-schema}outbox_task_metrics
        """)
    void refreshMetricsViewConcurrently();

    @Modifying
    @Transactional
    @Query(nativeQuery = true, value = """
            refresh materialized view {h-schema}outbox_task_metrics
        """)
    void refreshMetricsView();

    @Query(nativeQuery = true, value = """
            select *
            from {h-schema}outbox_task_metrics o
        """)
    List<OutboxTaskTypeCounter> getMetricsView();

    List<OutboxTask> findAllByEntityIdAndStatusInAndTypeIn(UUID entityId, Set<OutboxTaskStatus> statuses, Set<String> taskTypes);
}
