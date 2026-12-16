using DevExpress.ExpressApp;
using DevExpress.ExpressApp.DC;
using DevExpress.ExpressApp.Security;
using DevExpress.Persistent.Base;
using DevExpress.Persistent.BaseImpl.PermissionPolicy;
using DevExpress.Persistent.Validation;
using DevExpress.Xpo;

using System.ComponentModel;
using System.Linq;
using System.Text.Json.Serialization;

namespace FarosCORE;

[MapInheritance(MapInheritanceType.ParentTable)]
[DefaultProperty(nameof(UserName))]
public class ApplicationUser : PermissionPolicyUser, ISecurityUserWithLoginInfo, ISecurityUserLockout
{
    private int accessFailedCount;
    private DateTime lockoutEnd;

    public ApplicationUser(Session session) : base(session) { }

    [Browsable(false)]
    public int AccessFailedCount
    {
        get => accessFailedCount;
        set => SetPropertyValue(nameof(AccessFailedCount), ref accessFailedCount, value);
    }

    [Browsable(false)]
    public DateTime LockoutEnd
    {
        get => lockoutEnd;
        set => SetPropertyValue(nameof(LockoutEnd), ref lockoutEnd, value);
    }

    // --- GOOGLE DRIVE ENTEGRASYON ALANLARI ---
    private string _googleEmail;
    [RuleRequiredField("Zorunlu_GoogleEmail", DefaultContexts.Save, "Google Drive entegrasyonu için geçerli bir Gmail/Workspace adresi zorunludur!")]
    public string GoogleEmail
    {
        get => _googleEmail;
        set => SetPropertyValue(nameof(GoogleEmail), ref _googleEmail, value);
    }

    [Association("User-Permissions"), DevExpress.Xpo.Aggregated]
    [XafDisplayName("Drive Yetkileri")]
    public XPCollection<UserFolderPermission> DrivePermissions
    {
        get => GetCollection<UserFolderPermission>(nameof(DrivePermissions));
    }


    [Browsable(false)]
    [NonCloneable]
    [JsonIgnore]
    [DevExpress.Xpo.Aggregated, Association("User-LoginInfo")]
    public XPCollection<ApplicationUserLoginInfo> LoginInfo
    {
        get => GetCollection<ApplicationUserLoginInfo>(nameof(LoginInfo));
    }

    [JsonIgnore]
    IEnumerable<ISecurityUserLoginInfo> IOAuthSecurityUser.UserLogins => LoginInfo.OfType<ISecurityUserLoginInfo>();

    ISecurityUserLoginInfo ISecurityUserWithLoginInfo.CreateUserLoginInfo(string loginProviderName, string providerUserKey)
    {
        ApplicationUserLoginInfo result = new ApplicationUserLoginInfo(Session);
        result.LoginProviderName = loginProviderName;
        result.ProviderUserKey = providerUserKey;
        result.User = this;
        return result;
    }
}