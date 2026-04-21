using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BloodBankAPI.Models
{
    public class Notification
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string Message { get; set; } = string.Empty;

        [MaxLength(50)]
        public string Type { get; set; } = "info"; // success, warning, danger, info

        public bool IsRead { get; set; } = false;

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        // العلاقة مع المستخدم (اختياري)
        public int? UserId { get; set; }

        // رابط للصفحة (اختياري)
        [MaxLength(200)]
        public string? Link { get; set; }

        // أيقونة مخصصة (اختياري)
        [MaxLength(50)]
        public string? Icon { get; set; }
    }
}