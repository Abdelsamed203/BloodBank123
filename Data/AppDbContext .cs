using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }

        public DbSet<Donor> Donors { get; set; }
        public DbSet<BloodUnit> BloodUnits { get; set; }
        public DbSet<BloodRequest> BloodRequests { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<ActivityLog> ActivityLogs { get; set; }
        public DbSet<HospitalStats> HospitalStats { get; set; }
    }
}
