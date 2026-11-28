package ru.auroraform.common.contract;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.ToString;

import java.util.ArrayList;
import java.util.List;

/**
 * Успешный ответ с массивом данных
 */
@Data
public abstract class PageDTO<T> {

    @ToString.Exclude
    @Schema(requiredMode = Schema.RequiredMode.REQUIRED, nullable = true, description = "Массив данных")
    @JsonInclude(JsonInclude.Include.ALWAYS)
    protected List<T> content = new ArrayList<>();

    @Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, description = "Количество элементов на текущей странице. При использовании offset, limit отсутствует")
    private Integer numberOfElements;

    @Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, description = "Текущая страница после фильтрации. Нумерация начинается с 0. "
                                                                           + "Отсутствует, если выдача без пагинации или при offset, limit")
    private Integer number;

    @Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, description = "Общее количество элементов после фильтрации. "
                                                                           + "Отсутствует, если выдача без пагинации или при offset, limit")
    private Long totalElements;

    @Schema(requiredMode = Schema.RequiredMode.NOT_REQUIRED, description = "Общее количество страниц после фильтрации. При использовании offset, limit отсутствует")
    private Integer totalPages;
}
