package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.dto.PageJournalDto;
import ci.dgtcp.hc.service.JournalConsultationService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

@SecurityRequirement(name = "bearerAuth")

@RestController
@RequestMapping("/admin/journal")
@PreAuthorize("hasRole('ADMIN_HC')")
@RequiredArgsConstructor
public class AdminJournalController {

    private final JournalConsultationService service;

    /** Consultation en lecture seule, du plus récent au plus ancien, avec filtres facultatifs. */
    @GetMapping
    public PageJournalDto rechercher(
            @RequestParam(required = false) String matricule,
            @RequestParam(required = false) String auteur,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate du,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate au,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int taille) {
        return service.rechercher(matricule, auteur, action, du, au, page, taille);
    }

    /** Liste des actions présentes dans le journal, pour alimenter un filtre. */
    @GetMapping("/actions")
    public List<String> actions() {
        return service.actions();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> erreurMetier(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }
}