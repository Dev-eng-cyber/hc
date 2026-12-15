package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.dto.AgentDto;
import ci.dgtcp.hc.dto.AgentMotDePasseDto;
import ci.dgtcp.hc.dto.CreationAgentRequest;
import ci.dgtcp.hc.dto.ReshAgentDto;
import ci.dgtcp.hc.entity.ReshAgent;
import ci.dgtcp.hc.service.AgentAdminService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

@SecurityRequirement(name = "bearerAuth")

@RestController
@RequestMapping("/admin/agents")
@PreAuthorize("hasRole('ADMIN_HC')")
@RequiredArgsConstructor
public class AdminAgentController {

    private final AgentAdminService service;

    @GetMapping("/resh")
    public ReshAgentDto rechercherDansResh(@RequestParam String matricule, @RequestParam String telephone) {
        return service.rechercherDansResh(matricule, telephone);
    }

    @GetMapping("/candidats")
    public List<ReshAgent> candidats() {
        return service.candidats();
    }

    @GetMapping
    public List<AgentDto> lister() {
        return service.lister();
    }

    @PostMapping
    public ResponseEntity<AgentMotDePasseDto> creer(
            @RequestBody CreationAgentRequest request, Authentication auth, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.creer(request.matricule(), request.telephone(), auth.getName(), ip(http)));
    }

    @PostMapping("/{matricule}/suspendre")
    public AgentDto suspendre(@PathVariable String matricule, Authentication auth, HttpServletRequest http) {
        return service.suspendre(matricule, auth.getName(), ip(http));
    }

    @PostMapping("/{matricule}/reactiver")
    public AgentDto reactiver(@PathVariable String matricule, Authentication auth, HttpServletRequest http) {
        return service.reactiver(matricule, auth.getName(), ip(http));
    }

    @PostMapping("/{matricule}/deverrouiller")
    public AgentDto deverrouiller(@PathVariable String matricule, Authentication auth, HttpServletRequest http) {
        return service.deverrouiller(matricule, auth.getName(), ip(http));
    }

    @PostMapping("/{matricule}/mot-de-passe")
    public AgentMotDePasseDto reinitialiser(@PathVariable String matricule, Authentication auth, HttpServletRequest http) {
        return service.reinitialiserMotDePasse(matricule, auth.getName(), ip(http));
    }

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<Map<String, String>> erreurMetier(RuntimeException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }

    private static String ip(HttpServletRequest r) {
        String f = r.getHeader("X-Forwarded-For");
        return (f != null && !f.isBlank()) ? f.split(",")[0].trim() : r.getRemoteAddr();
    }
}