using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IRequestService
    {
        Task<List<BloodRequest>> GetAllAsync();
        Task<BloodRequest> CreateAsync(BloodRequest request);
        Task<BloodRequest?> ProcessRequest(int id);
    }
}
