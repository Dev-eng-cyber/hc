package ci.dgtcp.hc.dto;

import ci.dgtcp.hc.entity.ApplicationCliente;
import java.util.List;

public record ApplicationDto(
        Long id, String clientId, String code, String nom, String referent,
        String statut, String postLogoutRedirectUri,
        List<String> redirectUris, List<String> scopes) {

    public static ApplicationDto de(ApplicationCliente a) {
        return new ApplicationDto(
                a.getId(), a.getClientId(), a.getCode(), a.getNom(), a.getReferent(),
                a.getStatut().name(), a.getPostLogoutRedirectUri(),
                a.getRedirectUris().stream().sorted().toList(),
                a.getScopes().stream().sorted().toList());
    }
}