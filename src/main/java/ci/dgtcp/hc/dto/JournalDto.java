package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.Journal;

import java.time.LocalDateTime;

public record JournalDto(
        Long id, LocalDateTime dateHeure, String action,
        String matriculeAgent, String auteurMatricule,
        String adresseIp, String details) {

    public static JournalDto de(Journal j) {
        return new JournalDto(j.getId(), j.getDateHeure(), j.getAction(),
                j.getMatriculeAgent(), j.getAuteurMatricule(),
                j.getAdresseIp(), j.getDetails());
    }
}