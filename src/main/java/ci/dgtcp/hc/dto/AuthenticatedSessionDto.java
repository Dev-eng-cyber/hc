package ci.dgtcp.hc.dto;

public record AuthenticatedSessionDto(
        AgentDto agent,
        String consoleToken,
        Long expiresIn) {}
