using System;
using System.Collections.Generic;

namespace FarosCORE;

public interface ITenantContextService
{
    Guid? TenantId { get; }
    bool IsAdminTenant { get; }
    string? TenantName { get; }
    object? TenantObject { get; }

}