package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.Fonctionnalite;

public record FonctionnaliteDto(Long id, String code, String libelle) {
    public static FonctionnaliteDto de(Fonctionnalite f) {
        return new FonctionnaliteDto(f.getId(), f.getCode(), f.getLibelle());
    }
}