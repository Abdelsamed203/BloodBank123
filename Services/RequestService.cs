using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class RequestService : IRequestService
    {
        private readonly AppDbContext _context;
        private readonly INotificationService _notificationService;

        public RequestService(AppDbContext context, INotificationService notificationService)
        {
            _context = context;
            _notificationService = notificationService;
        }

        public async Task<List<BloodRequest>> GetAllAsync()
        {
            return await _context.BloodRequests.ToListAsync();
        }

        public async Task<BloodRequest> CreateAsync(BloodRequest request)
        {
            // Ensure fields have values
            request.PatientName = request.PatientName ?? "Unknown";
            request.HospitalName = request.HospitalName ?? "Unknown";
            request.Status = "Pending";
            request.RequestDate = DateTime.UtcNow;

            _context.BloodRequests.Add(request);
            await _context.SaveChangesAsync();

            // Send notification for new request
            await _notificationService.CreateNotification(
                title: "New Blood Request",
                message: $"New blood request from {request.HospitalName} - Patient: {request.PatientName}, Type: {request.BloodType}, Quantity: {request.Quantity} units",
                type: "warning",
                link: "/requests.html"
            );

            return request;
        }

        public async Task<BloodRequest?> ProcessRequest(int id)
        {
            var request = await _context.BloodRequests.FindAsync(id);
            if (request == null) return null;

            var blood = await _context.BloodUnits
                .FirstOrDefaultAsync(x => x.BloodType == request.BloodType);

            if (blood != null && blood.Quantity >= request.Quantity)
            {
                blood.Quantity -= request.Quantity;
                request.Status = "Approved";

                await _notificationService.CreateNotification(
                    title: "Request Approved",
                    message: $"Blood request #{id} has been approved. {request.Quantity} units of {request.BloodType} dispatched to {request.HospitalName}.",
                    type: "success",
                    link: "/requests.html"
                );
            }
            else
            {
                request.Status = "Rejected";

                await _notificationService.CreateNotification(
                    title: "Request Rejected",
                    message: $"Blood request #{id} could not be fulfilled. Insufficient stock of {request.BloodType}.",
                    type: "danger",
                    link: "/requests.html"
                );
            }

            await _context.SaveChangesAsync();
            return request;
        }
    }
}