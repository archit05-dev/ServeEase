package com.serveease.backend.service;

import com.serveease.backend.dto.provider.DailyAvailabilityDto;
import com.serveease.backend.dto.provider.ProviderScheduleResponse;
import com.serveease.backend.dto.provider.UpdateProviderScheduleRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderAvailability;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.ProviderAvailabilityRepository;
import com.serveease.backend.repository.ProviderProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

class ProviderAvailabilityServiceTest {

    private ProviderProfileService providerProfileService;
    private ProviderProfileRepository providerProfileRepository;
    private ProviderAvailabilityRepository availabilityRepository;
    private ProviderAvailabilityService availabilityService;
    private ProviderProfile provider;

    @BeforeEach
    void setUp() {
        providerProfileService = mock(ProviderProfileService.class);
        providerProfileRepository = mock(ProviderProfileRepository.class);
        availabilityRepository = mock(ProviderAvailabilityRepository.class);
        availabilityService = new ProviderAvailabilityService(
                providerProfileService,
                providerProfileRepository,
                availabilityRepository
        );

        User user = new User("Ravi", "ravi@example.com", "9876543210", "hashed", Role.PROVIDER);
        provider = new ProviderProfile(user);
        ReflectionTestUtils.setField(provider, "id", 10L);
        provider.setApprovalStatus(ApprovalStatus.APPROVED);
        provider.setSlotIntervalMinutes(30);

        when(providerProfileService.getAuthenticatedProvider("ravi@example.com"))
                .thenReturn(provider);
        when(providerProfileRepository.saveAndFlush(any(ProviderProfile.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    private List<DailyAvailabilityDto> buildValidWeek() {
        return List.of(
                new DailyAvailabilityDto(DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(17, 0), false),
                new DailyAvailabilityDto(DayOfWeek.TUESDAY, LocalTime.of(10, 0), LocalTime.of(18, 0), false),
                new DailyAvailabilityDto(DayOfWeek.WEDNESDAY, null, null, true),
                new DailyAvailabilityDto(DayOfWeek.THURSDAY, LocalTime.of(9, 0), LocalTime.of(17, 0), false),
                new DailyAvailabilityDto(DayOfWeek.FRIDAY, LocalTime.of(8, 30), LocalTime.of(16, 30), false),
                new DailyAvailabilityDto(DayOfWeek.SATURDAY, LocalTime.of(10, 0), LocalTime.of(14, 0), false),
                new DailyAvailabilityDto(DayOfWeek.SUNDAY, LocalTime.of(11, 0), LocalTime.of(15, 0), true)
        );
    }

    @Test
    void getScheduleReturnsUnconfiguredWhenEmpty() {
        when(availabilityRepository.findByProviderProfile_Id(10L)).thenReturn(List.of());

        ProviderScheduleResponse response = availabilityService.getSchedule("ravi@example.com");

        assertFalse(response.isConfigured());
        assertEquals(30, response.getSlotIntervalMinutes());
        assertTrue(response.getDays().isEmpty());
    }

    @Test
    void updateScheduleUpsertsIndependentDailyHoursAndPersistsSlotInterval() {
        when(availabilityRepository.findByProviderProfile_Id(10L)).thenReturn(List.of());
        when(availabilityRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        UpdateProviderScheduleRequest request = new UpdateProviderScheduleRequest();
        request.setSlotIntervalMinutes(45);
        request.setDays(buildValidWeek());

        ProviderScheduleResponse response =
                availabilityService.updateSchedule("ravi@example.com", request);

        assertTrue(response.isConfigured());
        assertEquals(45, response.getSlotIntervalMinutes());
        assertEquals(45, provider.getSlotIntervalMinutes());
        verify(providerProfileRepository).saveAndFlush(provider);

        assertEquals(7, response.getDays().size());
        assertEquals(DayOfWeek.MONDAY, response.getDays().get(0).getDayOfWeek());
        assertEquals(LocalTime.of(9, 0), response.getDays().get(0).getStartTime());
        assertEquals(LocalTime.of(10, 0), response.getDays().get(1).getStartTime());
        assertTrue(response.getDays().get(2).getDayOff());
        assertNull(response.getDays().get(2).getStartTime());
        assertNull(response.getDays().get(2).getEndTime());
        assertTrue(response.getDays().get(6).getDayOff());
        assertNull(response.getDays().get(6).getStartTime());
        assertNull(response.getDays().get(6).getEndTime());
    }

    @Test
    void updateScheduleReusesExistingRowsOnUpdate() {
        ProviderAvailability existingMon = new ProviderAvailability(
                provider, DayOfWeek.MONDAY, LocalTime.of(8, 0), LocalTime.of(12, 0), false
        );
        when(availabilityRepository.findByProviderProfile_Id(10L)).thenReturn(List.of(existingMon));
        when(availabilityRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        UpdateProviderScheduleRequest request = new UpdateProviderScheduleRequest();
        request.setDays(buildValidWeek());

        availabilityService.updateSchedule("ravi@example.com", request);

        assertEquals(LocalTime.of(9, 0), existingMon.getStartTime());
        assertEquals(LocalTime.of(17, 0), existingMon.getEndTime());
        verify(availabilityRepository).saveAll(anyList());
    }

    @Test
    void updateScheduleRejectsInvalidWeekAndIntervalWithoutSaving() {
        UpdateProviderScheduleRequest tooFew = new UpdateProviderScheduleRequest();
        tooFew.setDays(buildValidWeek().subList(0, 6));
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.updateSchedule("ravi@example.com", tooFew)
        ).getStatusCode());

        List<DailyAvailabilityDto> duplicateDay = new ArrayList<>(buildValidWeek());
        duplicateDay.set(1, new DailyAvailabilityDto(DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(17, 0), false));
        UpdateProviderScheduleRequest dupReq = new UpdateProviderScheduleRequest();
        dupReq.setDays(duplicateDay);
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.updateSchedule("ravi@example.com", dupReq)
        ).getStatusCode());

        List<DailyAvailabilityDto> badHours = new ArrayList<>(buildValidWeek());
        badHours.set(0, new DailyAvailabilityDto(DayOfWeek.MONDAY, LocalTime.of(17, 0), LocalTime.of(9, 0), false));
        UpdateProviderScheduleRequest badHoursReq = new UpdateProviderScheduleRequest();
        badHoursReq.setDays(badHours);
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.updateSchedule("ravi@example.com", badHoursReq)
        ).getStatusCode());

        List<DailyAvailabilityDto> missingTimes = new ArrayList<>(buildValidWeek());
        missingTimes.set(0, new DailyAvailabilityDto(DayOfWeek.MONDAY, null, LocalTime.of(17, 0), false));
        UpdateProviderScheduleRequest missingReq = new UpdateProviderScheduleRequest();
        missingReq.setDays(missingTimes);
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.updateSchedule("ravi@example.com", missingReq)
        ).getStatusCode());

        UpdateProviderScheduleRequest badInterval = new UpdateProviderScheduleRequest();
        badInterval.setSlotIntervalMinutes(2);
        badInterval.setDays(buildValidWeek());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.updateSchedule("ravi@example.com", badInterval)
        ).getStatusCode());

        verify(availabilityRepository, never()).saveAll(anyList());
        verify(providerProfileRepository, never()).saveAndFlush(any());
    }
}
