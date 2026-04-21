using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface INotificationService
    {
        Task<List<Notification>> GetAllAsync();
        Task<List<Notification>> GetUnreadAsync();
        Task<List<Notification>> GetReadAsync();
        Task<List<Notification>> GetByTypeAsync(string type);
        Task<Notification?> GetByIdAsync(int id);
        Task<Notification> AddAsync(Notification notification);

        // Add this method
        Task<Notification> CreateNotification(string title, string message, string type, string? link = null);

        Task<Notification?> MarkAsReadAsync(int id);
        Task<int> MarkAllAsReadAsync();
        Task<bool> DeleteAsync(int id);
        Task<int> DeleteAllAsync();
        Task<object> GetStatsAsync();
    }
}