package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.Agent;

public record AgentDto(
        String matricule, String nom, String prenom, String telephone,
        String structure, String statut, String profil,
        boolean premierConnexion, String methode2fa) {

    public static AgentDto de(Agent a) {
        return new AgentDto(a.getMatricule(), a.getNom(), a.getPrenom(), a.getTelephone(),
                a.getStructure(), a.getStatut(), a.getProfil(),
                a.isPremierConnexion(), a.getMethode2fa());
    }
}