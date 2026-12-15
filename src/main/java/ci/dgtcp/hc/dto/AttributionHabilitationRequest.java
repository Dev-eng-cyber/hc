package ci.dgtcp.hc.dto;

import java.util.List;

public record AttributionHabilitationRequest(
        String matricule,
        String applicationCode,
        String structure,
        List<String> groupes) {}