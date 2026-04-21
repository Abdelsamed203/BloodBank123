using Microsoft.AspNetCore.Mvc;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotificationController : ControllerBase
    {
        private readonly INotificationService _notificationService;

        public NotificationController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        // GET: api/Notification
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Notification>>> GetAll()
        {
            var notifications = await _notificationService.GetAllAsync();
            return Ok(notifications);
        }

        // GET: api/Notification/unread
        [HttpGet("unread")]
        public async Task<ActionResult<IEnumerable<Notification>>> GetUnread()
        {
            var notifications = await _notificationService.GetUnreadAsync();
            return Ok(notifications);
        }

        // GET: api/Notification/read
        [HttpGet("read")]
        public async Task<ActionResult<IEnumerable<Notification>>> GetRead()
        {
            var notifications = await _notificationService.GetReadAsync();
            return Ok(notifications);
        }

        // GET: api/Notification/type/{type}
        [HttpGet("type/{type}")]
        public async Task<ActionResult<IEnumerable<Notification>>> GetByType(string type)
        {
            var notifications = await _notificationService.GetByTypeAsync(type);
            return Ok(notifications);
        }

        // GET: api/Notification/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Notification>> GetById(int id)
        {
            var notification = await _notificationService.GetByIdAsync(id);
            if (notification == null) return NotFound();
            return Ok(notification);
        }

        // GET: api/Notification/stats
        [HttpGet("stats")]
        public async Task<ActionResult<object>> GetStats()
        {
            var stats = await _notificationService.GetStatsAsync();
            return Ok(stats);
        }

        // POST: api/Notification
        [HttpPost]
        public async Task<ActionResult<Notification>> Create(Notification notification)
        {
            var created = await _notificationService.AddAsync(notification);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        // PUT: api/Notification/5/mark-read
        [HttpPut("{id}/mark-read")]
        public async Task<ActionResult<Notification>> MarkAsRead(int id)
        {
            var notification = await _notificationService.MarkAsReadAsync(id);
            if (notification == null) return NotFound();
            return Ok(notification);
        }

        // PUT: api/Notification/mark-all-read
        [HttpPut("mark-all-read")]
        public async Task<ActionResult<object>> MarkAllAsRead()
        {
            var count = await _notificationService.MarkAllAsReadAsync();
            return Ok(new { message = $"تم تعليم {count} إشعار كمقروء", count });
        }

        // DELETE: api/Notification/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _notificationService.DeleteAsync(id);
            if (!result) return NotFound();
            return NoContent();
        }

        // DELETE: api/Notification/all
        [HttpDelete("all")]
        public async Task<ActionResult<object>> DeleteAll()
        {
            var count = await _notificationService.DeleteAllAsync();
            return Ok(new { message = $"تم حذف {count} إشعار", count });
        }
    }
}