package ci.dgtcp.hc.dto;

import java.util.List;

public record CreationApplicationRequest(
        String code,
        String nom,
        String referent,
        String postLogoutRedirectUri,
        List<String> redirectUris,
        List<String> scopes) {}