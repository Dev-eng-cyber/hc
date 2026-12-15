package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.Fonctionnalite;
import ci.dgtcp.hc.entity.GroupeApplication;

import java.util.List;

public record GroupeDto(Long id, String code, String libelle, List<String> fonctionnalites) {
    public static GroupeDto de(GroupeApplication g) {
        return new GroupeDto(g.getId(), g.getCode(), g.getLibelle(),
                g.getFonctionnalites().stream().map(Fonctionnalite::getCode).sorted().toList());
    }
}