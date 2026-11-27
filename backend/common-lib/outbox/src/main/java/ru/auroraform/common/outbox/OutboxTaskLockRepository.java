package ru.auroraform.common.outbox;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface OutboxTaskLockRepository extends JpaRepository<OutboxTaskLock, UUID> {
    @Modifying
    @Query(nativeQuery = true, value = """
        insert into outbox_task_lock (id) values (:entityId)
        on conflict (id) do update set id = excluded.id
        """)
    void insert(UUID entityId);

    @Query(nativeQuery = true, value = """
        select l.* from outbox_task_lock l
        where exists (
            select 1 from outbox_task t
            where t.entity_id = l.id and t.status = 'NEW' and t.type in (:taskTypes)
              and (t.start_after_at is null or t.start_after_at <= now())
              and (t.expires_at is null or t.expires_at > now())
              and not exists (
                  select 1 from outbox_task active
                  where active.entity_id = t.entity_id and active.type = t.type and active.status = 'IN_PROGRESS'
              )
        )
        order by l.id limit :limit for update skip locked
        """)
    List<OutboxTaskLock> findNewTasksAndTryToLock(Set<String> taskTypes, int limit);

    @Modifying
    @Transactional
    @Query(nativeQuery = true, value = """
        delete from outbox_task_lock l where not exists (
            select 1 from outbox_task t where t.entity_id = l.id
        ) and l.id in (select id from outbox_task_lock for update skip locked)
        """)
    void deleteOrphans();
}
