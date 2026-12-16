using DevExpress.ExpressApp.MultiTenancy;
using FarosCORE;
using System;
using System.Collections.Generic;
using System.Linq;

namespace FarosCore;

public class TenantContextService : ITenantContextService
{
    private readonly ITenantProvider tenantProvider;

    public TenantContextService(ITenantProvider tenantProvider)
    {
        this.tenantProvider = tenantProvider;
    }


    public object? TenantObject => tenantProvider?.TenantObject;
    public Guid? TenantId => tenantProvider?.TenantId;
    public string? TenantName => tenantProvider?.TenantName;

    public bool IsAdminTenant
    {
        get
        {
            var tenant = tenantProvider?.TenantObject as ApplicationTenant;
            return tenant?.IsAdminTenant ?? false;
        }
    }
}