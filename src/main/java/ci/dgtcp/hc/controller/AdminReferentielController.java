package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.dto.*;
import ci.dgtcp.hc.service.ReferentielApplicationService;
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
@RequestMapping("/admin/applications/{appId}")
@PreAuthorize("hasRole('ADMIN_HC')")
@RequiredArgsConstructor
public class AdminReferentielController {

    private final ReferentielApplicationService service;

    @GetMapping("/fonctionnalites")
    public List<FonctionnaliteDto> fonctionnalites(@PathVariable Long appId) {
        return service.fonctionnalites(appId);
    }

    @PostMapping("/fonctionnalites")
    public ResponseEntity<FonctionnaliteDto> creerFonctionnalite(
            @PathVariable Long appId, @RequestBody CreationFonctionnaliteRequest req,
            Authentication auth, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.creerFonctionnalite(appId, req, auth.getName(), ip(http)));
    }

    @DeleteMapping("/fonctionnalites/{id}")
    public ResponseEntity<Void> supprimerFonctionnalite(
            @PathVariable Long appId, @PathVariable Long id, Authentication auth, HttpServletRequest http) {
        service.supprimerFonctionnalite(appId, id, auth.getName(), ip(http));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/groupes")
    public List<GroupeDto> groupes(@PathVariable Long appId) {
        return service.groupes(appId);
    }

    @PostMapping("/groupes")
    public ResponseEntity<GroupeDto> creerGroupe(
            @PathVariable Long appId, @RequestBody CreationGroupeRequest req,
            Authentication auth, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.creerGroupe(appId, req, auth.getName(), ip(http)));
    }

    @PutMapping("/groupes/{id}")
    public GroupeDto modifierGroupe(
            @PathVariable Long appId, @PathVariable Long id, @RequestBody CreationGroupeRequest req,
            Authentication auth, HttpServletRequest http) {
        return service.modifierGroupe(appId, id, req, auth.getName(), ip(http));
    }

    @DeleteMapping("/groupes/{id}")
    public ResponseEntity<Void> supprimerGroupe(
            @PathVariable Long appId, @PathVariable Long id, Authentication auth, HttpServletRequest http) {
        service.supprimerGroupe(appId, id, auth.getName(), ip(http));
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> erreurMetier(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }

    private static String ip(HttpServletRequest r) {
        String f = r.getHeader("X-Forwarded-For");
        return (f != null && !f.isBlank()) ? f.split(",")[0].trim() : r.getRemoteAddr();
    }
}