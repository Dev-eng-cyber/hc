package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.dto.ApplicationDto;
import ci.dgtcp.hc.dto.ApplicationSecretDto;
import ci.dgtcp.hc.dto.CreationApplicationRequest;
import ci.dgtcp.hc.dto.ModificationApplicationRequest;
import ci.dgtcp.hc.service.ApplicationAdminService;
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
@RequestMapping("/admin/applications")
@PreAuthorize("hasRole('ADMIN_HC')")
@RequiredArgsConstructor
public class AdminApplicationController {

    private final ApplicationAdminService service;

    @GetMapping
    public List<ApplicationDto> lister() {
        return service.lister();
    }

    @GetMapping("/{id}")
    public ApplicationDto detail(@PathVariable Long id) {
        return service.detail(id);
    }

    @PostMapping
    public ResponseEntity<ApplicationSecretDto> creer(
            @RequestBody CreationApplicationRequest request,
            Authentication auth, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.creer(request, auth.getName(), ip(http)));
    }

    @PutMapping("/{id}")
    public ApplicationDto modifier(@PathVariable Long id,
                                   @RequestBody ModificationApplicationRequest request,
                                   Authentication auth, HttpServletRequest http) {
        return service.modifier(id, request, auth.getName(), ip(http));
    }

    @PostMapping("/{id}/suspendre")
    public ApplicationDto suspendre(@PathVariable Long id, Authentication auth, HttpServletRequest http) {
        return service.suspendre(id, auth.getName(), ip(http));
    }

    @PostMapping("/{id}/reactiver")
    public ApplicationDto reactiver(@PathVariable Long id, Authentication auth, HttpServletRequest http) {
        return service.reactiver(id, auth.getName(), ip(http));
    }

    @PostMapping("/{id}/secret")
    public ApplicationSecretDto regenererSecret(@PathVariable Long id, Authentication auth, HttpServletRequest http) {
        return service.regenererSecret(id, auth.getName(), ip(http));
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