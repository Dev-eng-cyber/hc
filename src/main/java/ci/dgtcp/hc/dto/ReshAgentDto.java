package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.ReshAgent;

public record ReshAgentDto(
        String matricule, String nom, String prenom, String telephone,
        String structure, boolean actif) {

    public static ReshAgentDto de(ReshAgent r) {
        return new ReshAgentDto(r.getMatricule(), r.getNom(), r.getPrenom(),
                r.getTelephone(), r.getStructure(), r.isActif());
    }
}