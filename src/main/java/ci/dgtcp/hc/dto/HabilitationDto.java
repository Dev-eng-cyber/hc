package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.Habilitation;
import java.time.LocalDate;

public record HabilitationDto(
        Long id, String matricule, String applicationCode,
        String structure, String groupe,
        LocalDate dateAttribution, String attribuePar) {

    public static HabilitationDto de(Habilitation h) {
        return new HabilitationDto(
                h.getId(), h.getAgent().getMatricule(), h.getApplication().getCode(),
                h.getStructure(), h.getGroupe(),
                h.getDateAttribution(), h.getAttribuePar());
    }
}