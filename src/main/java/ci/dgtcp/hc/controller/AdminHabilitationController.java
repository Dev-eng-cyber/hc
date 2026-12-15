package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.dto.AttributionHabilitationRequest;
import ci.dgtcp.hc.dto.HabilitationDto;
import ci.dgtcp.hc.service.HabilitationAdminService;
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
@RequestMapping("/admin/habilitations")
@PreAuthorize("hasRole('ADMIN_HC')")
@RequiredArgsConstructor
public class AdminHabilitationController {

    private final HabilitationAdminService service;

    @GetMapping
    public List<HabilitationDto> lister(@RequestParam String matricule) {
        return service.lister(matricule);
    }

    @PostMapping
    public ResponseEntity<List<HabilitationDto>> attribuer(
            @RequestBody AttributionHabilitationRequest request,
            Authentication auth, HttpServletRequest http) {
        List<HabilitationDto> crees = service.attribuer(request, auth.getName(), ip(http));
        return ResponseEntity.status(HttpStatus.CREATED).body(crees);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> retirer(
            @PathVariable Long id, Authentication auth, HttpServletRequest http) {
        service.retirer(id, auth.getName(), ip(http));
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