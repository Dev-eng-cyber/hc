package ci.dgtcp.hc.dto;

import java.util.List;

public record PageJournalDto(
        List<JournalDto> contenu, int page, int taille,
        long totalElements, int totalPages) {}