package ci.dgtcp.hc.dto;

public record AgentMotDePasseDto(AgentDto agent, String motDePasseProvisoire, String avertissement) {

    public static AgentMotDePasseDto de(AgentDto agent, String mdp) {
        return new AgentMotDePasseDto(agent, mdp,
                "Communiquez ce mot de passe provisoire à l'agent : il ne sera plus affiché.");
    }
}