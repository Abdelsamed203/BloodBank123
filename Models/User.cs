using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class User
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        [MaxLength(100)]
        public string Email { get; set; } = string.Empty;

        [Required]
        public string Password { get; set; } = string.Empty;

        [MaxLength(50)]
        public string Role { get; set; } = "Admin";

        // Add this field
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        // Optional: Last login tracking
        public DateTime? LastLoginAt { get; set; }
    }
}