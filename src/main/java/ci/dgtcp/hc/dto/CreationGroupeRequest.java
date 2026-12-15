package ci.dgtcp.hc.dto;

import java.util.List;

public record CreationGroupeRequest(String code, String libelle, List<String> fonctionnalites) {}